"""
Repository Layer Initialization
MongoDB-integrated with factory functions
"""

from .farmer_repo import FarmerRepo, FarmerRepoSync, create_farmer_repo
from .inventory_repo import inventoryRepo, inventoryRepoSync, create_inventory_repo
from .inventory_log_repo import inventoryLogRepo, inventoryLogRepoSync, create_inventory_log_repo
from .market_repo import MarketRepo, MarketRepoSync, create_market_repo
from .alert_repo import AlertRepo, AlertRepoSync, create_alert_repo
from .audit_repo import AuditRepo, AuditRepoSync, create_audit_repo

__all__ = [
    # Async classes
    "FarmerRepo",
    "inventoryRepo",
    "inventoryLogRepo",
    "MarketRepo",
    "AlertRepo",
    "AuditRepo",
    # Sync classes
    "FarmerRepoSync",
    "inventoryRepoSync",
    "inventoryLogRepoSync",
    "MarketRepoSync",
    "AlertRepoSync",
    "AuditRepoSync",
    # Factory functions
    "create_farmer_repo",
    "create_inventory_repo",
    "create_inventory_log_repo",
    "create_market_repo",
    "create_alert_repo",
    "create_audit_repo"
]
