"""This module includes test cases for US#38 Issue#81"""

# pylint: disable=unused-argument
import json
from endpoint.scanner import Scanner


def test_scan_logged_correctly(
    tmp_path,
    patch_subprocess_run_all,
    patch_subprocess_popen_single,
    mock_requests_post,
):
    """
    Valid Input: one valid tcpdump line should be logged
    References Test Case 400
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    # Flush buffer so file is created
    scanner.logger.flush_locked()

    assert log_file.exists()
    with open(log_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    assert "readings" in data
    assert len(data["readings"]) == 1


def test_scan_single_invalid(
    tmp_path,
    patch_subprocess_run_all,
    patch_subprocess_popen_single_malformed,
    mock_requests_post,
):
    """
    Valid Input: one invalid tcpdump line -> no file created
    References Test Case 401
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    # Flushing and empty buffer does not create a file
    scanner.logger.flush_locked()

    assert not log_file.exists()


def test_malformed_tcpdump_lines_skipped(
    tmp_path,
    patch_subprocess_run_all,
    patch_subprocess_popen_malformed,
    mock_requests_post,
):
    """
    Invalid Input(s): malformed lines should be skipped
    References Test Case 402
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    scanner.logger.flush_locked()

    assert log_file.exists()
    with open(log_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    readings = data.get("readings", [])
    # Only the valid line should be logged
    assert len(readings) == 1


def test_partial_tcpdump_lines(
    tmp_path,
    patch_subprocess_run_all,
    patch_subprocess_popen_partial,
    mock_requests_post,
):
    """
    Invalid Input(s): lines missing MAC or RSSI should be skipped
    References Test Case 403
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), "http://fake-endpoint")

    scanner.logger.flush_locked()

    assert log_file.exists()
    with open(log_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    readings = data.get("readings", [])
    # Only the valid line should be logged
    assert len(readings) == 1
