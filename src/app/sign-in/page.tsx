import { SignIn as NeonSignIn } from '@stackframe/stack';

const SignIn = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-[380px] space-y-8">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-brand">Rezz</h1>
        </div>

        <NeonSignIn />
      </div>
    </div>
  );
};

export default SignIn;
