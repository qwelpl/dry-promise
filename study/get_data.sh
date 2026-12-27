#!/bin/sh
# Downloads the harvests, district borders and Africa outline. The weather is read straight from NASA's public storage.
cd "$(dirname "$0")" && mkdir -p data && cd data
B=https://raw.githubusercontent.com/HarvestStat/HarvestStat-Africa/main/public
curl -LO $B/hvstat_africa_data_v1.2.csv && curl -LO $B/hvstat_africa_boundary_v1.2.gpkg
curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson
