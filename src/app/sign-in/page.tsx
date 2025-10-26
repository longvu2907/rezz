import { SignIn as NeonSignIn } from '@stackframe/stack';

const SignIn = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-[380px] space-y-8">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-brand">Rezz</h1>
        </div>
        <p className="text-center text-sm text-foreground">
          Earn higher returns than SIP by contributing funds smarter in sync with market movess. 
        </p>

        <NeonSignIn />
      </div>
    </div>
  );
};

export default SignIn;
