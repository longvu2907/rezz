import { SignUp as NeonSignUp } from '@stackframe/stack';

const SignUp = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-[380px] space-y-8">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-brand">Rezz</h1>
        </div>

        <NeonSignUp />
      </div>
    </div>
  );
};

export default SignUp;
