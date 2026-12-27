# fetch weather and build the matched table -> matched.pkl
import xarray as xr,pandas as pd,numpy as np,geopandas as gpd,warnings,pickle
from shapely.geometry import Point
warnings.filterwarnings('ignore')
import os;os.chdir(os.path.dirname(os.path.abspath(__file__)));P='data/'
d=pd.read_csv(P+'hvstat_africa_data_v1.2.csv',low_memory=False)
d=d[(d['product']=='Maize')&(d['yield']>0)&(d.qc_flag==0)]
k=['fnid','season_name','crop_production_system'];n=d.groupby(k).harvest_year.nunique().reset_index(name='n').sort_values('n',kind='stable').drop_duplicates(['fnid','season_name'],keep='last')
d=d.merge(n[k],on=k).drop_duplicates(['fnid','season_name','harvest_year'])
b=gpd.read_file(P+'hvstat_africa_boundary_v1.2.gpkg');b.columns=[c.lower() if c!='geometry' else c for c in b]
print(b.columns.tolist())
b=b[b.fnid.isin(d.fnid)].drop_duplicates('fnid').reset_index(drop=True)
rows=[]
for i,g in enumerate(b.geometry):
  x0,y0,x1,y1=g.bounds;p=g.representative_point();s=[(p.x,p.y)]
  for x in np.linspace(x0,x1,7)[1:-1]:
    for y in np.linspace(y0,y1,7)[1:-1]:
      if g.contains(Point(x,y)):s.append((x,y))
  rows+=[(i,*q) for q in s]
r=pd.DataFrame(rows,columns=['u','x','y']);print(len(r))
def pts(z,vs,start):
  ds=xr.open_zarr('s3://nasa-power/'+z,storage_options={'anon':True},consolidated=True).sel(time=slice(start,'2026-10-31'));o={}
  for v in vs:
    a=ds[v].sel(lat=xr.DataArray(r.y.values,dims='p'),lon=xr.DataArray(r.x.values,dims='p'),method='nearest').transpose('time','p').load()
    f=pd.DataFrame(a.values).T.groupby(r.u.values).mean().T;f.columns=b.fnid;f.index=[t.year*12+t.month-1 for t in pd.to_datetime(a.time.values)];o[v]=f.where(f>-90);print(v,f.shape)
  return o
W=pts('merra2/temporal/power_merra2_monthly_temporal_utc.zarr',['PRECTOTCORR','GWETROOT','T2M_MAX'] ,'1981-01-01')
W.update(pts('imerg/temporal/power_imerg_monthly_temporal_utc.zarr',['IMERG_PRECTOT'],'2000-06-01'))
pickle.dump((d,b,W),open('matched.pkl','wb'))
