# Roadmap — Smart Irrigation Advisor

## Stage 1 (done)
- Landing page, sign in / sign up (email + Google), add farm, weather, recommendation card, 7-day forecast, English / Hindi / Telugu

## Stage 2 — next
- [ ] Map pin for farm location (village search and "use my location" exist)
- [ ] Soil sensors: sensor readings table, secured endpoint for an ESP32, "Simulate sensor" mode clearly labelled as simulated
- [ ] History: irrigation log with water used, "Mark as watered" button; logged irrigation feeds the water balance
- [ ] Save each day's recommendation (recommendations table)

## Stage 3
- [ ] Soil moisture chart: past 14 days and next 7
- [ ] Admin page to edit crop and soil values (admin role)
- [ ] ML hook: setting for an external forecasting API URL; show its predicted moisture on the chart, fall back to the water balance when empty or failing
