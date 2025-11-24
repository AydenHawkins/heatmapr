"""This module implements the ScannerException"""


class ScannerException(Exception):
    """Inherits from exception

    Attributes:
        message (str): The error message
    """

    def __init__(self, message):
        super().__init__(message)
