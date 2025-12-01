"""This module includes test cases for US#37 Issue#80"""

# pylint: disable=unused-argument
import json
from endpoint.scanner import Scanner


def test_scan_single_logged_correctly(
    tmp_path,
    patch_subprocess_run_all,
    patch_subprocess_popen_single,
    mock_requests_post,
):
    """
    Valid Input: one valid tcpdump line should be logged, with the correct MAC, RSSI, Time
    References Test Case 450
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    # Flush buffer so file is created
    scanner.logger.flush_locked()

    assert log_file.exists()
    with open(log_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    reading = data["readings"][0]
    assert reading["mac"] == "AA:BB:CC:DD:EE"
    assert reading["rssi"] == "-45"
    assert reading["localTime"] == "12:34:56.789012"


def test_scan_multiple_logged_correctly(
    tmp_path,
    patch_subprocess_run_all,
    patch_subprocess_popen_multiple,
    mock_requests_post,
):
    """
    Valid Input: all valid tcpdump line should be logged, with the correct MAC, RSSI, Time
    References Test Case 451
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    # Flush buffer so file is created
    scanner.logger.flush_locked()

    assert log_file.exists()
    with open(log_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    readings = data["readings"]
    assert len(readings) == 5
    # "12:34:50.789012 SA:AA:BB:CC:DD:EE -40dBm signal\n"
    for i, reading in enumerate(readings):
        assert reading["mac"] == "AA:BB:CC:DD:EE"
        assert reading["rssi"] == f"-4{i}"
        assert reading["localTime"] == f"12:34:5{i}.789012"


def test_malformed_tcpdump_lines_skipped(
    tmp_path,
    patch_subprocess_run_all,
    patch_subprocess_popen_malformed,
    mock_requests_post,
):
    """
    Invalid Input(s): malformed lines should be skipped
    References Test Case 452
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    scanner.logger.flush_locked()

    assert log_file.exists()
    with open(log_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    readings = data.get("readings", [])
    # Only the valid line should be logged, with MAC, RSSI, time
    assert readings[0]["mac"] == "AA:BB:CC:DD:EE"
    assert readings[0]["rssi"] == "-45"
    assert readings[0]["localTime"] == "12:34:56.789012"


def test_partial_tcpdump_lines(
    tmp_path,
    patch_subprocess_run_all,
    patch_subprocess_popen_partial,
    mock_requests_post,
):
    """
    Invalid Input(s): lines missing MAC or RSSI should be skipped
    References Test Case 453
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    scanner.logger.flush_locked()

    assert log_file.exists()
    with open(log_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    readings = data.get("readings", [])
    # Only the valid line should be logged with MAC, RSSI, time
    assert len(readings) == 1
    assert readings[0]["mac"] == "AA:BB:CC:DD:EE"
    assert readings[0]["rssi"] == "-50"
    assert readings[0]["localTime"] == "12:35:02.000000"
