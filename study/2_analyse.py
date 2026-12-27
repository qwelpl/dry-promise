import os;os.chdir(os.path.dirname(os.path.abspath(__file__)))
import pandas as pd,numpy as np,pickle,warnings
warnings.filterwarnings('ignore')
d,b,W=pickle.load(open('matched.pkl','rb'))
d=d.reset_index(drop=True);d['s']=d.fnid+'|'+d.season_name
def months(r):
  a=int(r.planting_year)*12+int(r.planting_month)-1;z=int(r.harvest_year)*12+int(r.harvest_month)-1
  L=z-a
  return a,(L if L>0 else 1)
aL=[months(r) for r in d.itertuples()];d['a']=[x[0] for x in aL];d['L']=[x[1] for x in aL]
print('season len',d.L.describe()[['min','50%','max']].to_dict(),(d.L>11).sum())
d=d[d.L<=11].copy()
for v,f in W.items():
  F=f.to_numpy();ix={m:i for i,m in enumerate(f.index)};ci={c:i for i,c in enumerate(f.columns)}
  out=[]
  for r in d.itertuples():
    q=[ix.get(r.a+j) for j in range(r.L)]
    out.append([np.nan]*4 if None in q else (lambda x:[x.mean(),x[:max(1,round(len(x)/3))].mean(),x[len(x)//3:max(len(x)//3+1,-(-2*len(x)//3))].mean(),x[-max(1,round(len(x)/3)):].mean()])(F[q,ci[r.fnid]]))
  for j,w in enumerate(['all','early','mid','late']):d[f'{v}_{w}']=np.array(out)[:,j]
d.to_pickle('seasons.pkl')
def prep(col,miny=12,detr='lin'):
  e=d.dropna(subset=[col]).copy();e=e[e.groupby('s').harvest_year.transform('nunique')>=miny]
  def f(q):
    y=q['yield'].values;t=q.harvest_year.values
    if detr=='lin':z=np.polyval(np.polyfit(t-2000,y,1),t-2000)
    elif detr=='med5':z=np.array([np.median(y[np.abs(t-u)<=4]) for u in t])
    else:z=np.full(len(y),np.median(y))
    return pd.Series(z,index=q.index)
  e['tr']=pd.concat([f(q) for _,q in e.groupby('s')]);e=e[e.tr>0];e['rel']=e['yield']/e.tr;return e
def ev(e,col,p=.2,th=.75,asc=True):
  pay=e.groupby('s')[col].rank(pct=True,ascending=asc)<=p;L=e.rel<th
  return dict(n=len(e),bad=int(L.sum()),miss=int((L&~pay).sum()),missr=round((~pay[L]).mean(),3),chance=round((~pay).mean(),3),wasted=round((pay&~L).sum()/pay.sum(),3))
C='PRECTOTCORR_all';e=prep(C);print('MAIN',ev(e,C),e.fnid.nunique(),e.country.nunique(),e.harvest_year.min(),e.harvest_year.max())
I='IMERG_PRECTOT_all';ei=prep(I);print('IMERG',ev(ei,I),ei.fnid.nunique());print('merra same rows',ev(ei,C))
print('--windows');
for v in W:
  for w in ['all','early','mid','late']:print(v,w,ev(ei,f'{v}_{w}',asc=v!='T2M_MAX'))
print('--sens')
for th in(.5,.65,.85):print('th',th,ev(e,C,th=th))
for p in(.1,.3,.4):print('p',p,ev(e,C,p=p))
for dt in('med5','flat'):print(dt,ev(prep(C,detr=dt),C))
print('min20',ev(prep(C,20),C))
print('no Somalia',ev(e[e.country!='Somalia'],C))
# year-country cluster bootstrap
pay=e.groupby('s')[C].rank(pct=True)<=.2;L=e.rel<.75
g=pd.DataFrame(dict(k=e.country+e.harvest_year.astype(str),b=L,m=L&~pay)).groupby('k').sum();rng=np.random.default_rng(0)
x=[(lambda q:q.m.sum()/q.b.sum())(g.iloc[rng.integers(0,len(g),len(g))]) for _ in range(1000)];print('CI',np.percentile(x,[2.5,97.5]),len(g))
# learned rule, leave whole years out (5 blocks of years), pooled across districts
from sklearn.ensemble import HistGradientBoostingRegressor as H
from sklearn.linear_model import RidgeCV
cols=[f'{v}_{w}' for v in W for w in ['all','early','mid','late']]
e=ei.copy();yrs=np.sort(e.harvest_year.unique());blk=dict(zip(yrs,np.arange(len(yrs))*5//len(yrs)));e['f']=e.harvest_year.map(blk)
for nm in('ridge','gbm'):
  e['pred']=np.nan;e['th']=np.nan;e['sr']=np.nan;e['sth']=np.nan
  for f in range(5):
    T=e.f!=f;m=e[T].groupby('s')[cols].mean();s=e[T].groupby('s')[cols].std()+1e-6
    ok=e.s.isin(m.index)
    Z=(e[cols]-m.reindex(e.s).values)/s.reindex(e.s).values;Z=Z.clip(-4,4)
    # outcome relative to training-years trend
    tr={}
    for k_,q in e[T].groupby('s'):
      tr[k_]=np.polyfit(q.harvest_year-2000,q['yield'],1) if len(q)>=6 else [0,q['yield'].mean()]
    base=np.array([np.polyval(tr[k_],y-2000) if k_ in tr else np.nan for k_,y in zip(e.s,e.harvest_year)])
    y=(e['yield']/np.where(base>0,base,np.nan)).clip(0,2)
    Z['L']=e.L.values
    tt=T&ok&y.notna()&Z.notna().all(axis=1);M=RidgeCV(np.logspace(0,4,9)) if nm=='ridge' else H(max_depth=4,learning_rate=.05,max_iter=150,min_samples_leaf=60,random_state=0)
    M.fit(Z[tt],y[tt]);pr=pd.Series(M.predict(Z.fillna(0)),index=e.index)
    e.loc[~T,'pred']=pr[~T]
    # trigger from training years only
    e.loc[~T,'th']=pr[tt].groupby(e.s[tt]).quantile(.2).reindex(e.s[~T]).values
    e.loc[~T,'sr']=e.loc[~T,I];e.loc[~T,'sth']=e[T].groupby('s')[I].quantile(.2).reindex(e.s[~T]).values
  o=e.dropna(subset=['pred','th','sth']);L=o.rel<.75
  for nn,pay in((nm,o.pred<=o.th),('simple oos',o.sr<=o.sth)):print(nn,len(o),'bad',L.sum(),'miss',round((~pay[L]).mean(),3),'payrate',round(pay.mean(),3),'wasted',round((pay&~L).sum()/pay.sum(),3),'severe50 miss',round((~pay[o.rel<.5]).mean(),3))
