-- Players and scores per day, then average points per round
SELECT date, version, COUNT(*) AS players, ROUND(AVG(total)) AS avg_total, MAX(total) AS best
FROM results GROUP BY date, version ORDER BY date DESC LIMIT 30;
SELECT date, version, r.key + 1 AS round, ROUND(AVG(json_extract(r.value, '$[3]'))) AS avg_points
FROM results, json_each(results.rounds) AS r GROUP BY date, version, r.key ORDER BY date DESC, round LIMIT 50;
