import { AdminMemberProfileView } from "@/components/admin/admin-member-profile-view";

export default async function FounderMemberProfilePage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const { memberId } = await params;
  return <AdminMemberProfileView memberId={memberId} />;
}