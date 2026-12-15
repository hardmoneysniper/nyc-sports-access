import math

import geopandas as gpd
import pandas as pd
import pytest
from shapely.geometry import box

import export_dashboard_data
from pipeline import config

MILE_FT = 5280  # EPSG:2263 is in feet, so a 5280 ft square is exactly 1 sq mi


def _one_square_mile(i: int):
    return box(i * MILE_FT * 2, 0, i * MILE_FT * 2 + MILE_FT, MILE_FT)


def test_residuals_fit_only_residential_ntas_and_leave_others_unscored():
    # 10 residential NTAs of 1 sq mi each (so density == population) whose
    # travel time sits exactly on 50 - 5*ln(density): a residential-only fit
    # recovers that line, so every residential residual is 0. One parkland
    # NTA (NYC DCP NTAType "9") with 10 residents and a 200-minute trip is
    # a far-out outlier -- if it leaked into the fit it would bend the line
    # and push the residential residuals off 0.
    populations = [1_000, 2_000, 4_000, 8_000, 12_000, 20_000, 35_000, 50_000, 75_000, 100_000]
    travel_times = [50 - 5 * math.log(p) for p in populations]

    rows = [
        {"NTA2020": f"R{i}", "NTAType": "0", "total_population": p, "tt": t, "geometry": _one_square_mile(i)}
        for i, (p, t) in enumerate(zip(populations, travel_times))
    ]
    rows.append({"NTA2020": "PARK", "NTAType": "9", "total_population": 10, "tt": 200.0,
                 "geometry": _one_square_mile(len(populations))})

    merged = gpd.GeoDataFrame(rows, crs=config.CRS_PROJECTED)
    for group in config.SPORT_TYPE_GROUPS:
        merged[f"travel_time_{group}"] = merged["tt"]

    residuals = export_dashboard_data._compute_residuals(merged)["soccer"]

    residential = merged["NTAType"] == "0"
    assert residuals[residential].tolist() == pytest.approx([0.0] * len(populations), abs=1e-9)
    assert pd.isna(residuals[merged["NTA2020"] == "PARK"].iloc[0])
