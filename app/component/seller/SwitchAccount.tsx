'use client';

import { signOutTo } from '../../lib/marketplaceRole';

export default function SwitchAccount() {
  return (
    <>
      <p className="text-sm text-gray-600">You’re signed in as a buyer. Switch accounts to register or sign in as a seller.</p>
      <button type="button" onClick={() => signOutTo('/component/seller')}
        className="mt-4 w-full rounded-md bg-teal-700 py-3 text-sm font-semibold text-white hover:bg-teal-800">
        Sign out and switch to seller
      </button>
    </>
  );
}
