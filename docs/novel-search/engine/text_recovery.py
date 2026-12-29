"""공개 회차 전용 표시 순서, 문장 이미지, 인코딩 보정. 외부 스크립트는 실행하지 않는다."""
import codecs
import re
import public_documents as dom
from chapter_integrity import PublicEncodingError, validate_episode
import search_sources as ss

_original_decode=ss._decode_public
_LOSS='[문자 복구 불가]'
_MOJI=re.compile(r'[ÂÃâãæåäèéð][\x80-\xbf]|[ÃÂ][^\x00-\x7f]|[锟斤拷]{3}|(?:鏄|鐨|浣|璇|涓|鍙|銆|绗|繧|縺|蜿|譁)[^\x00-\x7f]')
_COMMON=set('一是我你他在有了和不人这這的说說就也大去为爲為而之还還把又看她得道个個那来來上中本小么麼都没沒有里裡什到时候時候能章第他下向天地会會好心身过過着著对對们們然让讓年出从從但很可像现現知道自己去前只想开開眼见見作者小說小说')
_ALLOWED={'gb18030','cp950','big5hkscs','utf-8','shift_jis','cp932','euc_jp','cp1252','cp1258','iso8859-1','euc_kr','cp949','ascii'}
_BAD=re.compile('[\ufffd\ue000-\uf8ff]')
def _score(s):
    return sum(c in _COMMON for c in s)-6*len(_MOJI.findall(s))-40*len(_BAD.findall(s))

def untangle(value):
    # 잘못 해석된 바이트를 정확히 재현할 수 있을 때만 한 번 되돌린다.
    if not _MOJI.search(value):
        return value
    for codec in ('latin1','cp1252','gb18030','cp950','cp932'):
        try:
            data=value.encode(codec)
            out=data.decode('utf-8')
            if data.decode(codec)!=value or out==value or _BAD.search(out):
                continue
            if _score(out)>_score(value) and (not _MOJI.search(out) or _score(out)-_score(value)>=15):
                return out
        except UnicodeError:
            pass
    return value

def decode(data,declared,preferred,mark):
    if data.startswith((codecs.BOM_UTF8,codecs.BOM_UTF16_LE,codecs.BOM_UTF16_BE,codecs.BOM_UTF32_BE,codecs.BOM_UTF32_LE)):
        try:
            return _original_decode(data,declared,preferred)
        except PublicEncodingError:
            enc='utf-8-sig' if data.startswith(codecs.BOM_UTF8) else 'utf-32' if data.startswith((codecs.BOM_UTF32_LE,codecs.BOM_UTF32_BE)) else 'utf-16'
            mark('문자 복구')
            return data.decode(enc,'replace')
    inner=re.search(rb'<(?:meta|[?]xml)\b[^>]*?(?:charset|encoding)\s*=\s*["\x27]?([\w-]+)',data[:8192],re.I)
    names=[ss._text_codec(s) for s in (inner[1].decode() if inner else '',declared,preferred)]
    names=[v if v in _ALLOWED else None for v in names]
    hints=[s for s in names if s and s not in ('iso8859-1','ascii','cp1252')]
    # GBK나 Big5로도 우연히 해석되는 UTF-8 원문은 UTF-8 바이트의 완전성을 먼저 확인한다.
    utf=ss._decode_text(data,'utf-8')
    if utf is not None:
        if hints and hints[0]!='utf-8' and not data.isascii():
            mark('UTF-8 판별')
        return utf
    candidates=list(dict.fromkeys(hints+['gb18030','cp950','cp932','euc_jp']+[s for s in names if s]))
    choices=[]
    for rank,enc in enumerate(candidates):
        raw=data.decode(enc,'replace')
        if '\x00' in raw:continue
        errors=raw.count('\ufffd')
        if rank==0 and enc!='utf-8' and not errors and not _BAD.search(raw):
            return raw
        # 원문 선언과 다른 후보는 손상이 줄고 문맥에 맞을 때만 채택한다.
        sample=re.sub('<[^>]{0,512}>','',raw[:120000])
        metric=_score(sample)-errors*80-3*rank
        if enc in names[:2]:metric+=25
        if enc.startswith(('cp125','iso8859')) and enc not in names[:2]:metric-=100
        choices.append((metric,-rank,enc,raw))
    if not choices:
        raise PublicEncodingError('문서의 문자 인코딩을 확인할 수 없습니다.')
    _,_,enc,text=max(choices)
    mark(enc.upper()+' → UTF-8')
    return text


def validate(chapter,title,text,mark):
    if not isinstance(text,str) or not isinstance(title,str):
        return validate_episode(chapter,title,text)
    fixed='\n'.join(untangle(line) for line in text.split('\n'))
    if fixed!=text:mark('문자열 재변환')
    if '\ufffd' in fixed:
        if not any(c.isalnum() for c in fixed.replace('\ufffd','')):
            raise PublicEncodingError('복구할 수 있는 본문 글자가 없습니다.')
        mark('문자 복구 불가 '+str(fixed.count('\ufffd'))+'곳')
        fixed=fixed.replace('\ufffd',_LOSS)
    if '\ufffd' in title and chapter.title and '\ufffd' not in chapter.title:
        # 원문에 남아 있는 제목 조각이 모두 같은 목차 제목에서 확인된 경우만 복원한다.
        if re.fullmatch('.*?'.join(re.escape(t) for t in title.split('\ufffd')),chapter.title):
            title=chapter.title
            mark('목차 제목 복구')
    return validate_episode(chapter,untangle(title),fixed)


_PROPERTIES={'display','visibility','opacity','content-visibility','order','flex-direction','flex-flow',
             'grid-row','grid-row-start','grid-column','grid-column-start','direction','unicode-bidi'}
def _props(raw):
    pairs={}
    for declaration in raw.split(';'):
        name,sep,value=declaration.partition(':')
        if sep and name.lower().strip() in _PROPERTIES:
            pairs[name.lower().strip()]=value.lower().replace('!important','').strip()
    return pairs

def _rules(page,article):
    # 페이지의 공통 스타일 중 본문과 조상 요소에는 적용될 수 없는 선택자를 먼저 거른다.
    tags,ids,classes=set(),set(),set()
    def remember(node):
        tags.add(node.tag)
        ids.add(node.attrs.get('id'))
        classes.update((node.attrs.get('class') or '').split())
    for node in article.nodes():
        remember(node)
    node=article.parent
    while node:
        remember(node)
        node=node.parent
    result=[]
    for style in dom.matching(page.root.nodes(),'style'):
        css=dom._CSS_COMMENT.sub('',''.join(s for s in style.children if isinstance(s,str))[:100000])
        for q,rule in dom._CSS_RULE.findall(css):
            props=_props(rule)
            if not props:continue
            for selector in q.split(','):
                seq=selector.replace('>',' > ').strip().split()
                if not seq or len(seq)>9 or '>' in (seq[0],seq[-1]):continue
                if all(x=='>' or dom._SELECTOR.fullmatch(x) for x in seq):
                    tag,identity,names=dom._SELECTOR.fullmatch(seq[-1]).groups()
                    if tag and tag not in tags or identity and identity not in ids:
                        continue
                    if names and not classes.issuperset(names[1:].split('.')):
                        continue
                    result.append(((selector.count('#'),selector.count('.'),len(seq)),seq,props))
                    if len(result)>350:raise ValueError('본문의 표시 규칙이 너무 많습니다.')
    return sorted(result,key=lambda r:r[0])

def _matches(node,seq):
    direct=True
    for selector in reversed(seq):
        if selector=='>':
            direct=True
            continue
        while node is not None and not next(dom.matching([node],selector),None):
            if direct:return False
            node=node.parent
        if node is None:return False
        direct=False
        node=node.parent
    return True

def _image(node,recognize):
    attrs=node.attrs
    if attrs.get('role') in ('presentation','none') or attrs.get('aria-hidden')=='true':
        return ''
    if any(str(attrs.get(s)) in ('0','1','0px','1px') for s in ('width','height')):return ''
    for key in ('alt','aria-label','data-text','title'):
        value=(attrs.get(key) or '').strip()
        if (value and len(value)<=4096 and not re.fullmatch(
            r'(?i)(?:img|image|photo|图|圖|图片|圖片|插图|插圖|文字|正文|加载中|載入中|이미지|[a-z0-9_-]+\.(?:png|jpg|gif|webp|jpeg))\s*\d*',value)
            and not value.startswith(('http:','https:','data:'))):
            return value
    source=next((attrs.get(a) for a in ('data-original','data-src','data-lazy-src','src') if attrs.get(a)),'')
    if re.search(r'(?i)(?:^|[/ _-])(?:ads?|banner|icon|avatar|tracker|emoji|logo|cover|spacer|loading|button)(?:[./ _-]|\d|$)',source[:160]):
        return ''
    if not source:return '[이미지 확인 필요]'
    return recognize(source.strip())


def arrange(page,article,recognize,mark,*,revealed=()):
    if not article or getattr(article,'wns_ready',False):return
    rules=_rules(page,article)
    def computed(n):
        props={}
        for _,selector,values in rules:
            if _matches(n,selector):props.update(values)
        props.update(_props(n.attrs.get('style') or ''))
        return props
    def hidden(n,sty):
        return (id(n) not in revealed and ('hidden'in n.attrs or sty.get('display')=='none'
                or sty.get('visibility') in ('hidden','collapse') or sty.get('content-visibility')=='hidden'
                or bool(re.fullmatch('0(?:[.]0+)?',sty.get('opacity','')))))
    parent=article
    while parent:
        if hidden(parent,computed(parent)):raise ValueError('비공개 또는 숨겨진 본문입니다.')
        parent=parent.parent
    def number(value,default):
        if value in (None,'auto','initial','normal'):return default
        if not re.fullmatch(r'[+-]?\d{1,7}',value):raise ValueError('본문 표시 순서를 확인할 수 없습니다.')
        return int(value)
    def walk(n,style,depth):
        if depth>100:raise ValueError('본문 구조가 너무 깊습니다.')
        if n.tag=='img':
            n.tag='span'
            n.children=[_image(n,recognize)]
            return
        if n.tag=='canvas' and not dom.plain_text(n):
            n.children=['[이미지 확인 필요]']
            mark('이미지 확인 필요')
        children=[]
        styles={}
        for child in n.children:
            if not isinstance(child,str):
                props=computed(child)
                if hidden(child,props) or dom._omitted(child,True) and id(child) not in revealed:continue
                styles[id(child)]=props
                walk(child,props,depth+1)
            children.append(child)
        rtl=(style.get('direction',n.attrs.get('dir','')) or '').lower()=='rtl'
        if rtl and (n.tag=='bdo' or 'override' in style.get('unicode-bidi','')):
            if any(not isinstance(c,str) or re.search(r'[\u0300-\u036f\u0590-\u08ff]',c) for c in children):
                raise ValueError('양방향 본문 순서가 복잡해 직접 확인이 필요합니다.')
            children=[''.join(children)[::-1]]
            mark('역순 복원')
        direction=style.get('flex-direction',style.get('flex-flow','')).split()
        reverse=any(v in direction for v in ('column-reverse','row-reverse'))
        grid=any(any(key.startswith('grid-') for key in v)for v in styles.values())
        ordered=any('order' in v for v in styles.values())
        if reverse or grid or ordered:
            children=[c for c in children if not isinstance(c,str) or c.strip()]
            if not all(not isinstance(c,str) for c in children):
                raise ValueError('본문 순서가 텍스트와 섞여 있습니다.')
            def pos(child):
                props=styles[id(child)]
                return (number(props.get('grid-row-start',props.get('grid-row')),1),
                        number(props.get('grid-column-start',props.get('grid-column')),1),
                        number(props.get('order'),0))
            if grid and len({pos(c)[:2] for c in children})!=len(children):
                raise ValueError('본문 격자의 순서가 겹칩니다.')
            children.sort(key=pos)
            if reverse:children.reverse()
            mark('화면 순서 복원')
        n.children=children
    walk(article,computed(article),0)
    article.wns_ready=True
