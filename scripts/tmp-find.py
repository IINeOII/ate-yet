import csv,json,re,sys,osmium
BOX={'桃園市':(24.59,120.98,25.12,121.48),'臺中市':(24.0,120.46,24.45,121.45),'臺南市':(22.88,120.03,23.41,120.66),'花蓮縣':(23.09,120.98,24.37,121.78),'嘉義市':(23.44,120.38,23.52,120.51)}
def norm(s):
    s=s.replace('台','臺').replace(' ','').translate(str.maketrans('０１２３４５６７８９','0123456789'))
    return re.sub(r'([一二三四五六七八九])段',lambda m:str('一二三四五六七八九'.index(m[1])+1)+'段',s)
T=[]
for r in csv.DictReader(open('sources/mohw-sfc.csv',encoding='utf-8')):
    a=norm(r['地址']); m=re.search(r'(?:.*?[區鄉鎮市])?(?:.*?[區鄉鎮市里村])?([^區鄉鎮市里村]*?(?:路|街|里|羅浮)(?:\d段)?(?:\d+巷)?)(\d+)',a.split(r['縣市'])[-1])
    T.append((r['縣市'],r['名稱'],m[1] if m else '?',int(m[2]) if m else 0,a))
NM=re.compile('社會福利服務|家庭福利服務|家庭服務中心|社福中心|社會福利綜合|社會福利大樓|公所$|戶政事務所$|衛生所$')
out=open('audit/tmp-osm.txt','w')
print(*T,sep='\n',file=out)
def hit(k,i,lat,lon,tags):
    st,no=norm(tags.get('addr:street','')),tags.get('addr:housenumber','')
    full=norm(tags.get('addr:full','')); name=tags.get('name','')
    d={k2:v for k2,v in tags if k2.startswith('addr') or k2 in('name','amenity','building','office')}
    if NM.search(name):
        for c,b in BOX.items():
            if b[0]<lat<b[2] and b[1]<lon<b[3]: print('NAME',c,k,i,round(lat,6),round(lon,6),json.dumps(d,ensure_ascii=False),file=out);break
    if not (st or full): return
    for c,n,s,num,a in T:
        b=BOX[c]
        if not(b[0]<lat<b[2] and b[1]<lon<b[3]): continue
        x=norm(st+no) if st else full
        m=re.search(re.escape(s)+r'(\d+)(?!巷|弄|段|\d)',x)
        if m and abs(int(m[1])-num)<=12: print('ADDR',n,int(m[1])-num,k,i,round(lat,6),round(lon,6),json.dumps(d,ensure_ascii=False),file=out)
class H(osmium.SimpleHandler):
    def node(s,n):
        if len(n.tags): hit('node',n.id,n.location.lat,n.location.lon,n.tags)
    def way(s,w):
        if not len(w.tags): return
        if not('name' in w.tags or 'addr:housenumber' in w.tags or 'addr:full' in w.tags): return
        p=[(x.lat,x.lon) for x in w.nodes if x.location.valid()]
        if p: hit('way',w.id,sum(a for a,_ in p)/len(p),sum(b for _,b in p)/len(p),w.tags)
H().apply_file(sys.argv[1],locations=True,idx='flex_mem')
