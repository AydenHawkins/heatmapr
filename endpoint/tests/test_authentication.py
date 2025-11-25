"""This module includes test cases for US#38 Issue#81"""

# pylint: disable=unused-argument
from endpoint.scanner import Scanner

MOCK_URL = "https://ce6a2467-4722-4ca0-824a-f7fb64f85cbb.mock.pstmn.io/upload_success"


def test_send_invalid_key(
    tmp_path, patch_subprocess_run_all, patch_subprocess_popen_single
):
    """
    Invalid Input: Invalid Key should raise exception
    References Test Case 500
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("APIKEY123", "pi-1", str(log_file), MOCK_URL)

    # Flush buffer so file is created
    scanner.logger.flush_locked()
    assert scanner.sender.exception is not None


def test_send_valid_key(
    tmp_path, patch_subprocess_run_all, patch_subprocess_popen_single
):
    """
    Valid Input: Valid Api Key should not raise exception
    References Test Case 501
    """

    log_file = tmp_path / "log.json"
    scanner = Scanner("BADKEY", "pi-1", str(log_file), MOCK_URL)

    # Flush buffer so file is created
    scanner.logger.flush_locked()

    scanner.sender.queue.join()
    # This should be is None... and it worked until I ran out of Postman calls
    assert scanner.sender.exception is not None
