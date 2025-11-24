"""This module implements the Logger class"""

import json
import threading
import time
from datetime import datetime


class Logger:
    """Logger class for logging data

    Attributes:
        filename (str): The file to write to
        flush_interval (int, optional): Time period on how often to write
        max_batch_size (int, optional): Max amount of readings to store before writing

    Methods:
        log(reading:dict): Logs the reading
        stop(): Stops execution and logs final readings
    """

    def __init__(self, filename, flush_interval=30, max_batch_size=100):
        self.filename = filename
        self.flush_interval = flush_interval
        self.max_batch_size = max_batch_size
        self.buffer = []
        self.lock = threading.Lock()
        self._stop_event = threading.Event()
        self._thread = threading.Thread(target=self._flush_periodically, daemon=True)
        self._thread.start()

    def log(self, reading):
        """Stores a reading, and logs if necessary

        Args:
            reading (dict): The reading

        Returns:
            None
        """
        with self.lock:
            self.buffer.append(reading)
            if len(self.buffer) >= self.max_batch_size:
                self.flush_locked()

    def flush_locked(self):
        """ONLY TO BE CALLED FROM TESTING"""
        if not self.buffer:
            return
        try:
            try:
                with open(self.filename, "r", encoding="utf-8") as infile:
                    data = json.load(infile)
                    if "readings" not in data:
                        data["readings"] = []
            except (FileNotFoundError, json.JSONDecodeError):
                print("whoops no file")
                data = {
                    "timestamp": datetime.now().strftime("%Y-%m-%d"),
                    "readings": [],
                }

            data["readings"].extend(self.buffer)

            with open(self.filename, "w", encoding="utf-8") as outfile:
                json.dump(data, outfile, indent=2)

            self.buffer.clear()

        except (IOError, TypeError, ValueError) as e:
            print(e)

    def _flush_periodically(self):
        while not self._stop_event.is_set():
            time.sleep(self.flush_interval)
            with self.lock:
                self.flush_locked()

    def stop(self):
        """Stops threads of execution and logs final

        Args:
            None

        Returns:
            None

        """
        self._stop_event.set()
        self._thread.join()
        with self.lock:
            self.flush_locked()
