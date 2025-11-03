"""This module is responsible for continually notifying the server 
that the endpoint is alive"""

import json
import requests


def send_heartbeat():
    """Attempts to make a post request to notify the server that the endpoint
            is still alive

    Args:
            None

    Returns:
            None

    """

    with open("/home/pi/.config/auth.json", encoding="utf-8") as config_file:
        config = json.load(config_file)

    api_key = config.get("api_key")
    name = config.get("name")
    mock_url = "https://bc8b818f-41f2-4a89-a91b-26b1da019459.mock.pstmn.io/heartbeat"
    # mock_url = "http://172.20.2.36:5001/api/heartbeat"

    headers = {"x-api-key": api_key, "name": name}

    try:
        # response = requests.post(MOCK_URL, headers=headers, timeout=20)
        response = requests.post(mock_url, headers=headers, timeout=20)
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


if __name__ == "__main__":
    send_heartbeat()
