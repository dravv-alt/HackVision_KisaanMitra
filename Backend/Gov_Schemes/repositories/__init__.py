"""
Repository Layer Initialization
MongoDB-integrated with factory functions
"""

from .farmer_repo import FarmerRepo, FarmerRepoSync, create_farmer_repo
from .scheme_repo import SchemeRepo, SchemeRepoSync, create_scheme_repo
from .scheme_api_client import SchemeAPIClient
from .alert_repo import AlertRepo, AlertRepoSync, create_alert_repo
from .audit_repo import AuditRepo, AuditRepoSync, create_audit_repo

__all__ = [
    # Async classes
    "FarmerRepo",
    "SchemeRepo",
    "AlertRepo",
    "AuditRepo",
    # Sync classes
    "FarmerRepoSync",
    "SchemeRepoSync",
    "AlertRepoSync",
    "AuditRepoSync",
    # API client (no async/sync distinction)
    "SchemeAPIClient",
    # Factory functions
    "create_farmer_repo",
    "create_scheme_repo",
    "create_alert_repo",
    "create_audit_repo",
]
