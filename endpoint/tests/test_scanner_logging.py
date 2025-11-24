import json
import pytest

def test_scan_logged_correctly(tmp_path,
                               patch_subprocess_run_all,
                               patch_subprocess_popen_single,
                               mock_requests_post):
    """
    Sunny day: one valid tcpdump line should be logged
    """
    from endpoint.scanner import Scanner

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    # Flush buffer so file is created
    scanner.logger._flush_locked()

    # File should exist now
    with open(log_file, "r") as f:
        data = json.load(f)

    assert "readings" in data
    reading = data["readings"][0]
    assert reading["mac"] == "AA:BB:CC:DD:EE"
    assert reading["rssi"] == "-45"
    assert reading["localTime"] == "12:34:56.789012"


def test_malformed_tcpdump_lines_skipped(tmp_path,
                                         patch_subprocess_run_all,
                                         patch_subprocess_popen_malformed,
                                         mock_requests_post):
    """
    Rainy day: malformed lines should be skipped
    """
    from endpoint.scanner import Scanner

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    scanner.logger._flush_locked()

    with open(log_file, "r") as f:
        data = json.load(f)

    readings = data.get("readings", [])
    # Only the valid line should be logged
    assert len(readings) == 1
    reading = readings[0]
    assert reading["mac"] == "AA:BB:CC:DD:EE"
    assert reading["rssi"] == "-45"
    assert reading["localTime"] == "12:34:56.789012"


def test_partial_tcpdump_lines(tmp_path,
                               patch_subprocess_run_all,
                               patch_subprocess_popen_partial,
                               mock_requests_post):
    """
    Rainy day: lines missing MAC or RSSI should be skipped
    """
    from endpoint.scanner import Scanner

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    scanner.logger._flush_locked()

    with open(log_file, "r") as f:
        data = json.load(f)

    readings = data.get("readings", [])
    # Only fully valid line should be logged
    assert len(readings) == 1
    reading = readings[0]
    assert reading["mac"] == "AA:BB:CC:DD:EE"
    assert reading["rssi"] == "-50"
    assert reading["localTime"] == "12:35:02.000000"
