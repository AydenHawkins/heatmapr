"""This module gets the api key from a file and tries to authenticate."""

import json
import requests


def send_data(filename):
    """Attempts to make a post request to an endpoint with data from a file

    Args:
        filename (str): The data to be sent to the endpoint

    Returns:
        None
    """
    with open("/home/pi/.config/auth.json", encoding="utf-8") as config_file:
        config = json.load(config_file)

    api_key = config.get("api_key")
    name = config.get("name")
    # MOCK_URL = "https://bc8b818f-41f2-4a89-a91b-26b1da019459.mock.pstmn.io/upload_success"
    mock_url = "http://172.20.2.36:5001/api/scans"

    headers = {"x-api-key": api_key, "name": name}
    with open(filename, encoding="utf-8") as data_file:
        payload = json.load(data_file)

    try:
        # response = requests.post(MOCK_URL, headers=headers, timeout=20)
        response = requests.post(mock_url, headers=headers, json=payload, timeout=20)
        response.raise_for_status()
        print(response.json())
    except requests.exceptions.HTTPError as errh:
        print("HTTP Error:", errh)
    except requests.exceptions.ConnectionError as errc:
        print("Connection Error:", errc)
    except requests.exceptions.Timeout as errt:
        print("Timeout Error:", errt)
    except requests.exceptions.RequestException as err:
        print("Unexpected Exception:", err)
