import { NextRequest, NextResponse } from 'next/server';
import { stackServerApp } from '@/stack/server';

const protectedRoutes = ['/dashboard'];
const publicRoutes = ['/sign-in', '/sign-up', '/'];

export default async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isProtectedRoute = protectedRoutes.includes(path);
  const isPublicRoute = publicRoutes.includes(path);

  try {
    const user = await stackServerApp.getUser();

    if (isProtectedRoute && !user) {
      return NextResponse.redirect(new URL('/sign-in', req.nextUrl));
    }

    if (
      isPublicRoute &&
      !!user &&
      !req.nextUrl.pathname.startsWith('/dashboard')
    ) {
      return NextResponse.redirect(new URL('/dashboard', req.nextUrl));
    }
  } catch (error) {
    console.error('Middleware error:', error);
    if (isProtectedRoute) {
      return NextResponse.redirect(new URL('/sign-in', req.nextUrl));
    }
  }

  if (path === '/') {
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl));
  }

  return NextResponse.next();
}

// Routes Middleware should not run on
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|.*\\.png$).*)'],
};
