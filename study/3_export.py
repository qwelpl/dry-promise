import os;os.chdir(os.path.dirname(os.path.abspath(__file__)))
import pandas as pd,numpy as np,geopandas as gpd,pickle,json,shapely,warnings
warnings.filterwarnings('ignore')
src=open('2_analyse.py').read().split("C='PRECTOTCORR_all'")[0].split("d.to_pickle('seasons.pkl')")
d=pd.read_pickle('seasons.pkl');exec(src[1])
C='PRECTOTCORR_all';e=prep(C);b=pickle.load(open('matched.pkl','rb'))[1]
SHORT={'Tanzania, United Republic of':'Tanzania'}
M='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
S=[]
for s,q in e.sort_values('harvest_year').groupby('s'):
  r=q.iloc[0];nm=[x for x in (r.admin_2,r.admin_1) if isinstance(x,str) and x.lower()!='none']
  S.append(dict(id=r.fnid,c=SHORT.get(r.country,r.country),n=nm[0] if nm else r.country,r=nm[1] if len(nm)>1 else '',s=r.season_name,m=f"{M[int(q.planting_month.mode()[0])-1]} to {M[int(q.harvest_month.mode()[0])-1]}",
   L=int(q.L.mode()[0]),y=q.harvest_year.astype(int).tolist(),v=[round(x,3) for x in q.rel],t=[round(x,2) for x in q['yield']],w=[round(x,3) for x in q[C]]))
ids={x['id'] for x in S};b=b[b.fnid.isin(ids)].copy()
def enc(g):
  P=g.geoms if g.geom_type=='MultiPolygon' else [g]
  P=[p for p in P if p.geom_type=='Polygon'];big=max(p.area for p in P)
  return [[[round(x,2),round(y,2)] for x,y in p.exterior.coords] for p in P if p.area>big*.02]
b['geometry']=b.geometry.make_valid().simplify(.03)
G={r.fnid:enc(r.geometry) for r in b.itertuples()}
ne=gpd.read_file('data/ne_110m_admin_0_countries.geojson');ne=ne[ne.CONTINENT=='Africa'];B=[p for g in ne.geometry for p in enc(g)]
json.dump(S,open('../harvests.json','w'),separators=(',',':'))
open('../data.js','w').write('window.HARVESTS='+json.dumps(S,separators=(',',':'),ensure_ascii=False)+';\nwindow.SHAPES='+json.dumps(G,separators=(',',':'))+';\nwindow.AFRICA='+json.dumps(B,separators=(',',':'))+';')
# reference results from the exported numbers
def ref(p,th):
  bad=miss=paid=hit=n=0
  for x in S:
    w=pd.Series(x['w']).rank(pct=True,method='min').values;v=np.array(x['v']);P=w<=p+1e-9;Lb=v<1-th
    bad+=Lb.sum();miss+=(Lb&~P).sum();paid+=P.sum();n+=len(v)
  return dict(p=p,drop=th,n=int(n),bad=int(bad),miss=int(miss),paid=int(paid))
R=[ref(p,t) for p in(.1,.2,.3,.4) for t in(.15,.25,.35,.5)];json.dump(R,open('../test/reference.json','w'))
print(len(S),len(ids),len({x['c'] for x in S}),[x for x in R if x['p']==.2 and x['drop']==.25])
