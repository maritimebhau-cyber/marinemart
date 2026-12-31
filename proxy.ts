import { NextRequest, NextResponse } from 'next/server';
import { marketCookie, marketplaceSession } from './app/lib/marketplaceSession';

const staffSignIn = new Set(['/admin', '/superadmin', '/subadmin', '/component/adminlogin', '/component/subadminlogin']);

function redirect(request: NextRequest, path: string) {
  const response = NextResponse.redirect(new URL(path, request.url));
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

async function staffSession(request: NextRequest) {
  if (!request.cookies.has('marinemart_admin')) return false;
  const { actor, readStore } = await import('./app/lib/adminStore');
  try {
    return Boolean(actor(request, await readStore()));
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  // The homepage needs its media, and staff authentication has its own checks.
  if (pathname === '/' || pathname === '/component/seller' || pathname === '/verify' || pathname === '/api/marketplace/verification' ||
      staffSignIn.has(pathname) || pathname === '/api/marketplace/session' ||
      pathname.startsWith('/api/category-media/') || pathname.startsWith('/api/admin/')) {
    return NextResponse.next();
  }
  if (pathname.startsWith('/admin/')) {
    return await staffSession(request) || process.env.NODE_ENV === 'development' && !process.env.MARINEMART_ADMIN_KEY
      ? NextResponse.next() : redirect(request, '/admin');
  }

  const session = await marketplaceSession(request.cookies.get(marketCookie)?.value);
  if (pathname === '/join') {
    if (session) return redirect(request, session.role === 'buyer' ? '/dashboard/buyer' : '/sellerdashboard/gstverifyform');
    return redirect(request, '/?signin=register' + (searchParams.get('type') === 'seller' ? '&type=seller' : ''));
  }
  const seller = /^\/(sellerdashboard|seller|component\/seller)(\/|$)/.test(pathname);
  if (!session && !await staffSession(request)) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Sign in to continue.' }, {
        status: 401, headers: { 'Cache-Control': 'private, no-store' },
      });
    }
    const target = new URLSearchParams(searchParams);
    target.delete('_rsc');
    const next = pathname + (target.size ? '?' + target : '');
    const prompt = new URLSearchParams({ signin: 'login', next });
    if (seller) prompt.set('type', 'seller');
    return redirect(request, '/?' + prompt);
  }
  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = {
  matcher: ['/((?!_next/static/|_next/image|_next/webpack-hmr|favicon.ico|images/|icon/).*)'],
};
