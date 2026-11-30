import { Notice } from '@/components/Profile';

export default function NotFound() {
  return (
    <Notice
      title="We couldn't find this profile"
      body="The link may be mistyped, or the profile has been removed. Check the address, or ask the person to share their QR code again."
    />
  );
}
