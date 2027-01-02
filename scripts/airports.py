"""Builds public/airports.json and src/lib/regions.ts.

Data: https://github.com/davidmegginson/ourairports-data (public domain).
Usage: python3 scripts/airports.py airports.csv
"""

import csv
import json
import sys
from collections import Counter, defaultdict

airports = []
continents = defaultdict(Counter)
with open(sys.argv[1], encoding="utf-8") as file:
    for row in csv.DictReader(file):
        continents[row["iso_country"]][row["continent"]] += 1
        if row["scheduled_service"] != "yes" or len(row["iata_code"]) != 3:
            continue
        if row["type"] not in ("large_airport", "medium_airport"):
            continue
        size = 0 if row["type"] == "large_airport" else 1
        airports.append(
            [row["iata_code"], row["municipality"], row["name"], row["iso_country"], size]
        )
airports.sort(key=lambda a: (a[4], a[0]))
with open("public/airports.json", "w", encoding="utf-8") as file:
    json.dump(airports, file, ensure_ascii=False, separators=(",", ":"))

# Countries that the map server keeps in its Central America region.
CENTRAL = "BZ CR CU DO GT HN HT JM NI PA SV BS PR TT BB".split()
OTHER = {"TR": "eu", "CY": "eu", "GE": "eu", "RU": "eu", "AZ": "as"}
NAMES = {"EU": "eu", "NA": "na", "SA": "sa", "AS": "as", "AF": "af", "OC": "oc"}
groups = defaultdict(list)
for country, counts in sorted(continents.items()):
    region = NAMES.get(counts.most_common(1)[0][0])
    region = "ca" if country in CENTRAL else OTHER.get(country, region)
    if region:
        groups[region].append(country.lower())
with open("src/lib/regions.ts", "w", encoding="utf-8") as file:
    file.write("// Made by scripts/airports.py. Countries in each region of the map server.\n")
    file.write("export const REGIONS: Record<string, string> = {\n")
    for region, countries in sorted(groups.items()):
        file.write(f'  {region}: "{" ".join(countries)}",\n')
    file.write("};\n")
print(len(airports))
