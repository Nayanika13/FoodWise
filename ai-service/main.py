from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import Literal

app = FastAPI(
    title="FoodWise AI Service",
    version="2.0.0"
)


class MealRecordInput(BaseModel):
    mealType: Literal["Breakfast", "Lunch", "Dinner", "Other"]
    unit: Literal["kg", "meals", "litres"]
    headcount: int = Field(ge=1)
    preparedQuantity: float = Field(gt=0)
    consumedQuantity: float = Field(ge=0)
    remainingQuantity: float = Field(ge=0)


class PredictionInput(BaseModel):
    mealType: Literal["Breakfast", "Lunch", "Dinner", "Other"]
    unit: Literal["kg", "meals", "litres"]
    headcount: int = Field(ge=1)
    records: list[MealRecordInput]


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "FoodWise AI",
        "model": "per_capita_forecasting"
    }


@app.post("/forecast")
def generate_forecast(records: list[MealRecordInput]):
    groups = {}

    for record in records:
        key = (record.mealType, record.unit)

        if key not in groups:
            groups[key] = {
                "mealType": record.mealType,
                "unit": record.unit,
                "records": 0,
                "consumed": 0.0,
                "prepared": 0.0,
                "remaining": 0.0
            }

        group = groups[key]
        group["records"] += 1
        group["consumed"] += record.consumedQuantity
        group["prepared"] += record.preparedQuantity
        group["remaining"] += record.remainingQuantity

    forecasts = []

    for group in groups.values():
        count = group["records"]

        forecasts.append({
            "mealType": group["mealType"],
            "unit": group["unit"],
            "records": count,
            "predictedDemand": round(group["consumed"] / count, 2),
            "suggestedPreparation": round(group["prepared"] / count, 2),
            "expectedSurplus": round(group["remaining"] / count, 2)
        })

    return {
        "method": "historical_average",
        "forecasts": forecasts
    }


@app.post("/predict")
def predict_meal(data: PredictionInput):
    matching = [
        record for record in data.records
        if record.mealType == data.mealType
        and record.unit == data.unit
    ]

    if not matching:
        return {
            "available": False,
            "message": "No matching historical meal records"
        }

    total_people = sum(r.headcount for r in matching)
    total_consumed = sum(r.consumedQuantity for r in matching)
    total_prepared = sum(r.preparedQuantity for r in matching)
    total_surplus = sum(r.remainingQuantity for r in matching)

    consumption_per_person = total_consumed / total_people
    surplus_per_person = total_surplus / total_people

    predicted_demand = consumption_per_person * data.headcount
    expected_surplus = surplus_per_person * data.headcount

    return {
        "available": True,
        "method": "historical_per_capita",
        "mealType": data.mealType,
        "unit": data.unit,
        "headcount": data.headcount,
        "recordsUsed": len(matching),
        "consumptionPerPerson": round(consumption_per_person, 3),
        "predictedDemand": round(predicted_demand, 2),
        "suggestedPreparation": round(
            predicted_demand + expected_surplus, 2
        ),
        "expectedSurplus": round(expected_surplus, 2)
    }