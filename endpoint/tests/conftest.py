import pytest
from unittest.mock import patch, MagicMock

# -------------------------------
# PATCH SUBPROCESS.RUN (ALL)
# -------------------------------

@pytest.fixture
def patch_subprocess_run_all():
    """
    Patch subprocess.run calls in Scanner to:
    - Pretend the dongle is present
    - Pretend monitor mode checks succeed
    - Pretend find_channel returns a channel
    """
    with patch("subprocess.run") as mock_run:
        mock_result = MagicMock()
        mock_result.stdout = (
            "TP-Link 802.11ac NIC\n"
            "Interface wlan0\n"
            "    type managed\n"
            "    channel 6 (2437 MHz)"
        )
        mock_run.return_value = mock_result
        yield mock_run


# -------------------------------
# TCPDUMP OUTPUT FIXTURES
# -------------------------------

@pytest.fixture
def tcpdump_lines_single():
    """Sunny day: one valid line"""
    return ["12:34:56.789012 SA:AA:BB:CC:DD:EE -45dBm signal\n"]


@pytest.fixture
def tcpdump_lines_malformed():
    """Rainy day: some lines malformed"""
    return [
        "12:34:56.789012 SA:AA:BB:CC:DD:EE -45dBm signal\n",  # valid
        "garbled line\n",
        "12:35:00.000000 SA:FF:EE:DD:CC:BB\n"  # missing signal
    ]


@pytest.fixture
def tcpdump_lines_partial():
    """Rainy day: lines missing MAC or RSSI"""
    return [
        "12:34:56.789012 -45dBm signal\n",  # missing MAC
        "12:35:01.123456 SA:11:22:33:44:55\n",  # missing RSSI
        "12:35:02.000000 SA:AA:BB:CC:DD:EE -50dBm signal\n"  # valid
    ]


# -------------------------------
# PATCH SUBPROCESS.POPEN
# -------------------------------

def make_popen_fixture(lines):
    """Helper to patch Popen and make stdout iterable for Scanner"""
    with patch("subprocess.Popen") as mock_popen:
        process_mock = MagicMock()
        process_mock.stdout = iter(lines)  # <-- iterable so Scanner loop runs
        mock_popen.return_value.__enter__.return_value = process_mock
        yield mock_popen


@pytest.fixture
def patch_subprocess_popen_single(tcpdump_lines_single):
    yield from make_popen_fixture(tcpdump_lines_single)


@pytest.fixture
def patch_subprocess_popen_malformed(tcpdump_lines_malformed):
    yield from make_popen_fixture(tcpdump_lines_malformed)


@pytest.fixture
def patch_subprocess_popen_partial(tcpdump_lines_partial):
    yield from make_popen_fixture(tcpdump_lines_partial)


# -------------------------------
# PATCH REQUESTS.POST
# -------------------------------

@pytest.fixture
def mock_requests_post():
    """Patch requests.post globally"""
    with patch("requests.post") as mock_post:
        response_mock = MagicMock()
        response_mock.raise_for_status.return_value = None
        response_mock.json.return_value = {"status": "ok"}
        mock_post.return_value = response_mock
        yield mock_post
