# Data sources

## wards_indore.geojson.json
- 85 IMC wards (2024 delimitation). Source: OpenCity / Oorvani Foundation (data.opencity.in), published via https://bharatlas.com/view/wards_indore
- Licence: CC0-1.0. Snapshot 2026-05-26, downloaded 2026-11-24.
- Slimmed to ward_no (sourcewardcode), ward_name (ward_lgd_name), ward_lgd_code. Validated: 85 features, ward numbers 1..85 unique, all coords in 22.63-22.82N, 75.77-75.99E.
- No zone field. Do not invent zones: add only from a sourced IMC ward-to-zone list.
