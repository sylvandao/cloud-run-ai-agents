-- Reference query: "We have budget for 3 coffee trucks - which Citi Bike stations?"
-- Heuristic: busiest weekday morning start stations (07:00-10:00) = commuters
-- who want coffee. Written by hand to compare against the agent's own SQL.
-- Always dry-run first: `bq query --dry_run --use_legacy_sql=false < coffee_truck_stations.sql`
-- Free: the BigQuery sandbox includes 1 TB of query processing per month.
WITH morning_starts AS (
  SELECT
    start_station_id,
    ANY_VALUE(start_station_name) AS station_name,
    ANY_VALUE(start_station_latitude) AS lat,
    ANY_VALUE(start_station_longitude) AS lon,
    COUNT(*) AS morning_trips
  FROM `bigquery-public-data.new_york_citibike.citibike_trips`
  WHERE starttime IS NOT NULL
    AND EXTRACT(DAYOFWEEK FROM starttime) BETWEEN 2 AND 6      -- Mon..Fri
    AND EXTRACT(HOUR FROM starttime) BETWEEN 7 AND 9           -- 07:00-09:59
  GROUP BY start_station_id
)
SELECT
  m.station_name,
  m.morning_trips,
  s.capacity,
  m.lat,
  m.lon
FROM morning_starts AS m
LEFT JOIN `bigquery-public-data.new_york_citibike.citibike_stations` AS s
  ON s.station_id = CAST(m.start_station_id AS STRING)          -- types differ: INT64 vs STRING
ORDER BY m.morning_trips DESC
LIMIT 3;
