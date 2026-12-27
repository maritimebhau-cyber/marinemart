import Login from '../../admin/Login';
import '../../admin/admin.css';

export const metadata = { title: 'Sub Admin sign in | MarineMart' };

export default function SubAdminLoginPage() {
  return <div className="mm-admin"><Login mode="subadmin" /></div>;
}
