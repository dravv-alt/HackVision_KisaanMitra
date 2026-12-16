"""
Land Pooling Engine for Collaborative Farming
"""

from typing import List, Optional, Dict
from datetime import datetime
import uuid

from ..models import LandPoolRequest, FarmerProfile
from ..constants import PoolStatus, PoolRequestType, PoolStage
from ..repositories import LandPoolRepo
from Backend.state_machine import TransitionTable, InvalidTransitionError


POOL_STATUS_TRANSITIONS = TransitionTable(
    allowed={
        PoolStatus.OPEN: {PoolStatus.MATCHED, PoolStatus.CLOSED},
        PoolStatus.MATCHED: {PoolStatus.CLOSED},
    },
    terminal={PoolStatus.CLOSED},
)

POOL_STAGE_TRANSITIONS = TransitionTable(
    allowed={
        PoolStage.FORMATION: {PoolStage.AGGREGATION},
        PoolStage.AGGREGATION: {PoolStage.NEGOTIATION},
        PoolStage.NEGOTIATION: {PoolStage.LOGISTICS},
        PoolStage.LOGISTICS: {PoolStage.PAYMENT},
    },
    terminal={PoolStage.PAYMENT},
)

POOL_STAGE_PROGRESS = {
    PoolStage.FORMATION: 20,
    PoolStage.AGGREGATION: 40,
    PoolStage.NEGOTIATION: 60,
    PoolStage.LOGISTICS: 80,
    PoolStage.PAYMENT: 100,
}


class LandPoolEngine:
    """Engine for land pooling requests and matchmaking"""
    
    def __init__(self, pool_repo: LandPoolRepo):
        self.repo = pool_repo

    def create_pool_request(
        self,
        farmer_id: str,
        request_type: PoolRequestType,
        land_size: float,
        district: str,
        pincode: str,
        crop_preference: Optional[str] = None,
        expected_members: Optional[int] = None
    ) -> LandPoolRequest:
        """Create a new land pooling or partner search request"""
        req = LandPoolRequest(
            requestId=str(uuid.uuid4()),
            farmerId=farmer_id,
            requestType=request_type,
            landSizeAcres=land_size,
            cropPreference=crop_preference,
            expectedMembers=expected_members,
            joinedFarmers=[farmer_id],
            district=district,
            pincode=pincode,
            currentStage=PoolStage.FORMATION,
            progressPct=POOL_STAGE_PROGRESS[PoolStage.FORMATION],
            status=PoolStatus.OPEN
        )
        return self.repo.create_pool_request(req)

    def find_matching_requests(
        self,
        farmer: FarmerProfile,
        district: Optional[str] = None,
    ) -> List[LandPoolRequest]:
        """Find open land pooling requests (optionally filtered by district)."""
        filters: Dict = {}
        if district:
            filters["district"] = district
        return self.repo.list_open_requests(filters)

    def _get_pool_or_raise(self, request_id: str) -> LandPoolRequest:
        req = self.repo.get_request(request_id)
        if not req:
            raise ValueError("Land pool request not found")
        return req

    def join_pool(self, request_id: str, farmer_id: str) -> LandPoolRequest:
        """Join an existing open land pool."""
        req = self._get_pool_or_raise(request_id)
        if req.status != PoolStatus.OPEN:
            raise InvalidTransitionError(
                f"Cannot join land pool in status '{req.status.value}'"
            )
        self.repo.join_request(request_id, farmer_id)
        return self._get_pool_or_raise(request_id)

    def advance_stage(
        self,
        request_id: str,
        next_stage: PoolStage,
    ) -> LandPoolRequest:
        """Advance a land pool to its next workflow stage."""
        req = self._get_pool_or_raise(request_id)
        if req.status == PoolStatus.CLOSED:
            raise InvalidTransitionError("Cannot advance stage on a closed land pool")

        POOL_STAGE_TRANSITIONS.assert_valid(req.currentStage, next_stage, "land_pool_stage")
        progress = POOL_STAGE_PROGRESS[next_stage]
        self.repo.update_pool_stage(request_id, next_stage, progress)
        return self._get_pool_or_raise(request_id)

    def close_pool(self, request_id: str, actor_id: str) -> LandPoolRequest:
        """Close an open or matched land pool."""
        req = self._get_pool_or_raise(request_id)
        if req.farmerId != actor_id:
            raise ValueError("Only the pool creator can close this land pool")
        POOL_STATUS_TRANSITIONS.assert_valid(req.status, PoolStatus.CLOSED, "land_pool")
        self.repo.update_pool_status(request_id, PoolStatus.CLOSED)
        return self._get_pool_or_raise(request_id)
