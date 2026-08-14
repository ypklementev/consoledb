from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import json



app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

buffer = {}

def load_data():
    global buffer
    try:
        with open("database.json", "r") as f:
            buffer = json.load(f)
    except:
        buffer = {}

def save_data():
    with open("database.json", "w") as f:
        json.dump(buffer, f)

class DataInput(BaseModel):
    data: str

class ChangeInput(BaseModel):
    id: str
    data: str

@app.on_event("startup")
def startup():
    load_data()

@app.get("/")
def main():
    return FileResponse("console.html")

@app.get("/list")
def list_data():
    return buffer

@app.post("/add")
def add_data(item: DataInput):
    global buffer
    new_id = str(len(buffer) + 1)
    buffer[new_id] = item.data
    save_data()
    return {"status": "ok", "id": new_id}

@app.post("/change")
def change_data(item: ChangeInput):
    if item.id in buffer:
        buffer[item.id] = item.data
        save_data()
        return {"status": "updated"}
    return {"error": "not found"}

@app.delete("/delete/{id}")
def delete_data(id: str):
    if id in buffer:
        buffer.pop(str(id))
        save_data()
        return {"status": "deleted"}
    return {"error": "not found"}

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)