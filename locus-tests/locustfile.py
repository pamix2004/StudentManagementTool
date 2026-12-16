import itertools
import json
import random
import string
import time

import gevent
import requests
from gevent.event import Event
from locust import HttpUser, task, between, events

numbers = itertools.cycle(range(1, 1001))
saved = {"cards": 0, "notes": 0, "answers": 0, "pomodoro": 0}

# akcja -> (ścieżka, treść żądania, status oczekiwany w zdarzeniu SSE)
POMODORO_STEPS = [
    ("start", "", {"duration_minutes": 25}, "RUNNING"),
    ("pause", "/pause", None, "PAUSED"),
    ("resume", "/resume", None, "RUNNING"),
    ("reset", "/reset", None, "ACKNOWLEDGED"),
]

def new_position():
    # unikalny klucz kolejności w formacie fractional-indexing
    chars = string.ascii_letters + string.digits
    return "b00" + "".join(random.choices(chars, k=10)) + "V"

class Student(HttpUser):
    host = "http://localhost:8080"
    wait_time = between(5, 15)

    def on_start(self):
        self.stream = None
        self.reader = None
        self.stopping = False

        email = f"user{next(numbers):04d}@test.local"
        r = self.client.post("/core-service/login", data={"email": email, "password": email})
        r.raise_for_status()
        self.client.headers["Authorization"] = f"Bearer {r.json()['access_token']}"

        self.boards = [b["id"] for b in self.client.get("/core-service/kanban").json()]
        self.columns = []
        for board in self.boards:
            data = self.open_board(board).json()
            self.columns += [c["id"] for c in data["listOfColumns"]]

        deck = self.client.get("/core-service/deck").json()[0]["id"]
        self.cards_url = f"/core-service/deck/{deck}/flashcards"
        r = self.client.get(self.cards_url, name="/core-service/deck/[id]/flashcards")
        self.flashcards = [f["id"] for f in r.json()]

        self.open_pomodoro()

    def on_stop(self):
        self.stopping = True
        if self.reader:
            self.reader.kill()
        if self.stream is not None:
            self.stream.close()

    def open_board(self, board):
        return self.client.get(f"/core-service/kanban/getData/{board}",
                               name="/core-service/kanban/getData/[id]")

    # --- SSE ---
    def open_pomodoro(self):
        self.expected = None
        self.received = Event()
        self.received_at = 0
        self.steps = itertools.cycle(POMODORO_STEPS)

        # czysty stan: timer z poprzedniego testu mógł zostać uruchomiony
        with self.client.post("/core-service/pomodoro/reset", catch_response=True) as r:
            if r.status_code == 409:  # ten użytkownik nigdy nie miał timera
                r.success()

        connected = Event()
        self.reader = gevent.spawn(self.listen, connected)
        if not connected.wait(timeout=20):
            self.log_sse("połączenie", 0, "brak połączenia po 20 s")

    def log_sse(self, name, ms, error=None):
        """Dopisuje własny wiersz do statystyk Locusta."""
        self.environment.stats.log_request("SSE", name, ms, 0)
        if error:
            self.environment.stats.log_error("SSE", name, error)

    def listen(self, connected):
        """Działa w tle i czyta strumień przez cały czas życia użytkownika."""
        started = time.perf_counter()
        try:
            self.stream = requests.get(
                f"{self.host}/core-service/pomodoro/events",
                headers={"Authorization": self.client.headers["Authorization"],
                         "Accept": "text/event-stream"},
                stream=True, timeout=(10, 30))  # serwer wysyła ping co 10 s
            self.stream.raise_for_status()
            self.log_sse("połączenie", (time.perf_counter() - started) * 1000)
            connected.set()

            for line in self.stream.iter_lines(chunk_size=1):
                if not line.startswith(b"data:"):
                    continue  # ping i nazwa zdarzenia
                data = json.loads(line[5:])
                if data.get("status") == self.expected:
                    self.received_at = time.perf_counter()
                    self.received.set()
            error = "serwer zamknął strumień"
        except Exception as e:
            error = type(e).__name__
        if not self.stopping:
            self.log_sse("przerwany strumień", 0, error)

    # --- odczyty ---
    @task(5)
    def kanban(self):
        self.open_board(random.choice(self.boards))

    @task(3)
    def notes(self):
        self.client.get("/core-service/note")

    @task(1)
    def statistics(self):
        self.client.get("/core-service/statistics")

    # --- zapisy ---
    @task(2)
    def add_card(self):
        r = self.client.post("/core-service/kanbanCard", json={
            "title": "LOCUST karta",
            "kanbanColumnId": random.choice(self.columns),
            "position": new_position()})
        if r.status_code == 201:
            saved["cards"] += 1

    @task(1)
    def add_note(self):
        r = self.client.post("/core-service/note", json={
            "title": "LOCUST notatka", "body": "test", "position": new_position()})
        if r.status_code == 201:
            saved["notes"] += 1

    @task(3)
    def answer_flashcard(self):
        r = self.client.post(f"{self.cards_url}/{random.choice(self.flashcards)}/answers",
                             json={"correct": random.choice([True, False])},
                             name="/core-service/deck/[id]/flashcards/[id]/answers")
        if r.status_code == 200:
            saved["answers"] += 1

    @task(2)
    def pomodoro(self):
        name, path, body, status = next(self.steps)
        # ustawiane przed żądaniem, bo zdarzenie może przyjść przed odpowiedzią HTTP
        self.expected = status
        self.received.clear()

        sent = time.perf_counter()
        r = self.client.post(f"/core-service/pomodoro{path}", json=body)
        if r.status_code != 200:
            return
        saved["pomodoro"] += 1

        if self.received.wait(timeout=5):
            self.log_sse(f"zdarzenie po {name}", (self.received_at - sent) * 1000)
        else:
            self.log_sse(f"zdarzenie po {name}", 5000, "brak zdarzenia w 5 s")

@events.test_stop.add_listener
def report(**kwargs):
    print("Potwierdzone zapisy:", saved)
