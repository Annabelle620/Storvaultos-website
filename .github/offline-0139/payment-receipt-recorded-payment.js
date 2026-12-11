'use strict';

async function read(pool,{organizationId,facilityId},receiptReference){
 const paymentId=Number(/^PAY-([1-9]\d*)$/.exec(receiptReference)?.[1]);
 if(!Number.isSafeInteger(paymentId))return null;
 return (await pool.query(`SELECT p.id,p.tenant_id,p.lease_id,p.payment_date,p.received_at occurred_at,
   p.amount,p.method,p.processor_reference transaction_reference
  FROM payments p JOIN leases l ON l.organization_id=p.organization_id AND l.facility_id=p.facility_id
   AND l.id=p.lease_id AND l.tenant_id=p.tenant_id
  WHERE p.organization_id=$1 AND p.facility_id=$2 AND p.id=$3 AND p.reversed_at IS NULL AND p.amount>0
   AND NOT EXISTS(SELECT 1 FROM payment_receipts r WHERE r.organization_id=p.organization_id
    AND r.facility_id=p.facility_id AND p.id=ANY(r.payment_ids))
   AND NOT EXISTS(SELECT 1 FROM staff_tender_payments r WHERE r.organization_id=p.organization_id
    AND r.facility_id=p.facility_id AND p.id=ANY(r.payment_ids))`,[organizationId,Number(facilityId),paymentId])).rows[0]||null;
}

module.exports={read};
