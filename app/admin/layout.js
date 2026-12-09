import AdminChrome from "@/components/admin/AdminChrome";

export const metadata = {
  title: { absolute: "BERS Admin" },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }) {
  return <AdminChrome>{children}</AdminChrome>;
}
