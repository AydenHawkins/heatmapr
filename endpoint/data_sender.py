"""This module implements the DataSender class"""

from queue import Queue
import threading
import requests


class DataSender:
    """DataSender class for uploading packets to the server

    Attributes:
        api_key (str): Unique api key used to authenticate
        name (str): The Pi's name i.e. seng-mu
        endpoint (str): The url to send data to

    Methods:
        send(data:dict): Sends the data to the server
    """

    def __init__(self, api_key, name, endpoint):
        self.api_key = api_key
        self.name = name
        self.endpoint = endpoint
        self.queue = Queue()
        self.headers = {"x-api-key": self.api_key, "name": self.name}

        worker = threading.Thread(target=self.worker, daemon=True)
        worker.start()

    def worker(self):
        """NOT TO BE CALLED OUTSIDE THIS CLASS

        Args:
            None

        Returns:
            None
        """
        while True:
            data = self.queue.get()  # this puts the thread to sleep if queue is empty
            try:
                response = requests.post(
                    self.endpoint, headers=self.headers, json=data, timeout=10
                )
                response.raise_for_status()
            except requests.exceptions.HTTPError as errh:
                print("HTTP Error:", errh)
            except requests.exceptions.ConnectionError as errc:
                print("Connection Error:", errc)
            except requests.exceptions.Timeout as errt:
                print("Timeout Error:", errt)
            except requests.exceptions.RequestException as err:
                print("Unexpected Exception:", err)
            finally:
                self.queue.task_done()
                print(response.json())

    def send(self, data):
        """Sends the data to the server

        Args:
            data (dict): The data to be sent

        Returns:
            None
        """
        self.queue.put(data)
