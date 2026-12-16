"""
Rental Engine for Collaborative Farming
"""

from typing import Optional
from datetime import datetime, timedelta
import uuid

from ..models import RentalRequest, EquipmentListing
from ..constants import RentalStatus, ListingStatus, PaymentMethod
from ..repositories import RentalRepo, EquipmentRepo
from Backend.state_machine import TransitionTable


RENTAL_TRANSITIONS = TransitionTable(
    allowed={
        RentalStatus.REQUESTED: {RentalStatus.APPROVED, RentalStatus.REJECTED, RentalStatus.CANCELLED},
        RentalStatus.APPROVED: {RentalStatus.ONGOING, RentalStatus.CANCELLED},
        RentalStatus.ONGOING: {RentalStatus.COMPLETED},
    },
    terminal={RentalStatus.REJECTED, RentalStatus.CANCELLED, RentalStatus.COMPLETED},
)


class RentalEngine:
    """Engine for managing the rental lifecycle and workflow"""
    
    def __init__(self, rental_repo: RentalRepo, equipment_repo: EquipmentRepo):
        self.rental_repo = rental_repo
        self.equipment_repo = equipment_repo

    def request_booking(
        self, 
        renter_id: str, 
        listing_id: str, 
        start_date: datetime, 
        end_date: datetime,
        payment_method: PaymentMethod = PaymentMethod.CASH_ON_DELIVERY
    ) -> RentalRequest:
        """Create a new booking request with validations"""
        listing = self.equipment_repo.get_listing(listing_id)
        
        if not listing:
            raise ValueError("Equipment listing not found")
            
        if listing.status != ListingStatus.AVAILABLE:
            raise ValueError("Equipment is currently not available for rent")
            
        if start_date < listing.availableFrom or end_date > listing.availableTo:
            raise ValueError("Requested dates are outside the equipment's availability range")
            
        # Calculate total amount
        days = max(1, (end_date - start_date).days + 1)
        total_amount = days * listing.pricePerDay
        
        request = RentalRequest(
            rentalId=str(uuid.uuid4()),
            listingId=listing_id,
            renterFarmerId=renter_id,
            ownerFarmerId=listing.ownerFarmerId,
            startDate=start_date,
            endDate=end_date,
            totalAmount=total_amount,
            paymentMethod=payment_method,
            status=RentalStatus.REQUESTED
        )
        
        return self.rental_repo.create_rental_request(request)

    def _get_rental_or_raise(self, rental_id: str) -> RentalRequest:
        rental = self.rental_repo.get_rental(rental_id)
        if not rental:
            raise ValueError("Rental request not found")
        return rental

    def approve_request(self, owner_id: str, rental_id: str) -> RentalRequest:
        """Approve a rental request and block the equipment"""
        rental = self._get_rental_or_raise(rental_id)
        if rental.ownerFarmerId != owner_id:
            raise ValueError("Only the owner can approve this request")

        RENTAL_TRANSITIONS.assert_valid(rental.status, RentalStatus.APPROVED, "rental")
        self.rental_repo.update_rental_status(rental_id, RentalStatus.APPROVED)
        self.equipment_repo.update_listing_status(rental.listingId, ListingStatus.BOOKED)
        return self._get_rental_or_raise(rental_id)

    def reject_request(self, owner_id: str, rental_id: str) -> RentalRequest:
        """Reject a rental request"""
        rental = self._get_rental_or_raise(rental_id)
        if rental.ownerFarmerId != owner_id:
            raise ValueError("Only the owner can reject this request")

        RENTAL_TRANSITIONS.assert_valid(rental.status, RentalStatus.REJECTED, "rental")
        self.rental_repo.update_rental_status(rental_id, RentalStatus.REJECTED)
        return self._get_rental_or_raise(rental_id)

    def start_rental(self, rental_id: str) -> RentalRequest:
        """Mark an approved rental as ongoing"""
        rental = self._get_rental_or_raise(rental_id)
        RENTAL_TRANSITIONS.assert_valid(rental.status, RentalStatus.ONGOING, "rental")
        self.rental_repo.update_rental_status(rental_id, RentalStatus.ONGOING)
        return self._get_rental_or_raise(rental_id)

    def complete_rental(self, rental_id: str) -> RentalRequest:
        """Complete an ongoing rental and release the equipment"""
        rental = self._get_rental_or_raise(rental_id)
        RENTAL_TRANSITIONS.assert_valid(rental.status, RentalStatus.COMPLETED, "rental")
        self.rental_repo.update_rental_status(rental_id, RentalStatus.COMPLETED)
        self.equipment_repo.update_listing_status(rental.listingId, ListingStatus.AVAILABLE)
        return self._get_rental_or_raise(rental_id)

    def cancel_rental(self, actor_id: str, rental_id: str) -> RentalRequest:
        """Cancel a requested or approved rental and release equipment if booked."""
        rental = self._get_rental_or_raise(rental_id)
        if actor_id not in {rental.renterFarmerId, rental.ownerFarmerId}:
            raise ValueError("Only renter or owner can cancel this rental")

        RENTAL_TRANSITIONS.assert_valid(rental.status, RentalStatus.CANCELLED, "rental")
        was_approved = rental.status == RentalStatus.APPROVED
        self.rental_repo.update_rental_status(rental_id, RentalStatus.CANCELLED)
        if was_approved:
            self.equipment_repo.update_listing_status(rental.listingId, ListingStatus.AVAILABLE)
        return self._get_rental_or_raise(rental_id)
