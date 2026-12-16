"""
Repositories Package for Collaborative Farming
MongoDB-integrated with factory functions
"""

from .farmer_repo import FarmerRepo, FarmerRepoSync, create_farmer_repo
from .equipment_repo import EquipmentRepo, EquipmentRepoSync, create_equipment_repo
from .rental_repo import RentalRepo, RentalRepoSync, create_rental_repo
from .land_pool_repo import LandPoolRepo, LandPoolRepoSync, create_land_pool_repo
from .residue_repo import ResidueRepo, ResidueRepoSync, create_residue_repo
from .alert_repo import AlertRepo, AlertRepoSync, create_alert_repo
from .audit_repo import AuditRepo, AuditRepoSync, create_audit_repo

__all__ = [
    # Async classes
    "FarmerRepo",
    "EquipmentRepo",
    "RentalRepo",
    "LandPoolRepo",
    "ResidueRepo",
    "AlertRepo",
    "AuditRepo",
    # Sync classes
    "FarmerRepoSync",
    "EquipmentRepoSync",
    "RentalRepoSync",
    "LandPoolRepoSync",
    "ResidueRepoSync",
    "AlertRepoSync",
    "AuditRepoSync",
    # Factory functions
    "create_farmer_repo",
    "create_equipment_repo",
    "create_rental_repo",
    "create_land_pool_repo",
    "create_residue_repo",
    "create_alert_repo",
    "create_audit_repo"
]
