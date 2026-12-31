import { redirect } from 'next/navigation';

export default function JoinPage() {
  redirect('/?signin=register');
}
