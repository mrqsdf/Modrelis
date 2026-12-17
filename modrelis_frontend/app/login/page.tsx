import LoginForm from "@/features/auth/LoginForm";
import Brand from "@/features/ui/Brand";

export default function LoginPage() {
    return (
        <main className="login">
            <section className="dialog" aria-labelledby="login-title">
                <header>
                    <Brand />
                    <h1 id="login-title">Bon retour.</h1>
                    <p>Connectez-vous à votre espace de travail.</p>
                </header>
                <LoginForm />
            </section>
        </main>
    );
}
