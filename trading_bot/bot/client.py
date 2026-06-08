import hashlib
import hmac
import logging
from typing import Dict, Optional
from urllib.parse import urlencode

import requests

from .logging_config import setup_logger

BASE_URL = "https://testnet.binancefuture.com"


class BinanceAPIError(Exception):
    def __init__(self, status_code: int, message: str):
        self.status_code = status_code
        self.message = message
        super().__init__(f"BinanceAPIError {status_code} | {message}")


class NetworkError(Exception):
    pass


class BinanceClient:
    base_url = BASE_URL

    def __init__(self, api_key: str, api_secret: str) -> None:
        self.api_key = api_key
        self.api_secret = api_secret
        self.logger = setup_logger("client")

    def _sign(self, params: Dict[str, str]) -> Dict[str, str]:
        import time

        signed_params = {**params, "timestamp": str(int(time.time() * 1000))}
        query_string = urlencode(signed_params, doseq=True)
        signature = hmac.new(
            self.api_secret.encode("utf-8"),
            query_string.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        signed_params["signature"] = signature
        return signed_params

    def get(self, endpoint: str, params: Optional[Dict[str, str]] = None, signed: bool = False) -> dict:
        params = params or {}
        request_params = {**params}

        if signed:
            request_params = self._sign(request_params)

        headers = {"X-MBX-APIKEY": self.api_key}
        url = f"{self.base_url}{endpoint}"

        try:
            response = requests.get(url, headers=headers, params=request_params, timeout=10)
        except requests.exceptions.ConnectionError as exc:
            self.logger.error("Connection error while requesting %s", url)
            raise NetworkError("Connection error") from exc
        except requests.exceptions.Timeout as exc:
            self.logger.error("Timeout while requesting %s", url)
            raise NetworkError("Request timed out") from exc

        self.logger.info("GET %s | status=%s", response.url, response.status_code)

        if response.status_code != 200:
            try:
                error = response.json()
                message = error.get("msg") or error.get("message") or response.text
            except ValueError:
                message = response.text
            raise BinanceAPIError(response.status_code, str(message))

        return response.json()

    def post(self, endpoint: str, params: Optional[Dict[str, str]] = None) -> dict:
        params = params or {}
        signed_params = self._sign(params)

        headers = {"X-MBX-APIKEY": self.api_key}
        query_string = urlencode(signed_params, doseq=True)
        url = f"{self.base_url}{endpoint}?{query_string}"

        scrubbed_params = {k: v for k, v in signed_params.items() if k != "signature"}
        self.logger.info("POST %s | %s", endpoint, scrubbed_params)

        try:
            response = requests.post(url, headers=headers, timeout=10)
        except requests.exceptions.ConnectionError as exc:
            self.logger.error("Connection error while posting %s", endpoint)
            raise NetworkError("Connection error") from exc
        except requests.exceptions.Timeout as exc:
            self.logger.error("Timeout while posting %s", endpoint)
            raise NetworkError("Request timed out") from exc

        self.logger.info("POST %s | status=%s", response.url, response.status_code)

        if response.status_code != 200:
            try:
                error = response.json()
                message = error.get("msg") or error.get("message") or response.text
            except ValueError:
                message = response.text
            raise BinanceAPIError(response.status_code, str(message))

        return response.json()

    def test_connection(self) -> dict:
        return self.get("/fapi/v2/account", signed=True)
