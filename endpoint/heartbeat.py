"""This module is responsible for continually notifying the server
that the endpoint is alive"""

import json
from endpoint.authentication import make_request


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

    make_request(mock_url, headers)


if __name__ == "__main__":
    send_heartbeat()
