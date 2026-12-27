import Login from '../../admin/Login';
import '../../admin/admin.css';

export const metadata = { title: 'Super Admin sign in | MarineMart' };

export default function SuperAdminLoginPage() {
  return <div className="mm-admin"><Login mode="superadmin" /></div>;
}
