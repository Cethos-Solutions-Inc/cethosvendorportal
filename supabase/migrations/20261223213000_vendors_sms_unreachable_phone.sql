-- Lets a vendor save a phone number that our SMS verification code can't reach
-- (Twilio 21612 / 21408, e.g. Bangladesh). vendor-verify-phone writes the number
-- here as well as to vendors.phone. The phone is "not verified" while the two are
-- equal, so any later change of vendors.phone drops the marker by itself.
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS sms_unreachable_phone text;

COMMENT ON COLUMN public.vendors.sms_unreachable_phone IS
  'Phone number saved without an SMS code because our SMS cannot reach it. While equal to vendors.phone, that phone is not verified and codes go by email only.';
