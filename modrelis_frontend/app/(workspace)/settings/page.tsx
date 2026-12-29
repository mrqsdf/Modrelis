import SettingsScreen from "@/features/settings/SettingsScreen";
import styles from "@/features/settings/Settings.module.css";

export default function SettingsPage() {
    return (
        <section className={styles.page}>
            <div className={styles.content}>
                <header className={styles.intro}>
                    <p className={styles.eyebrow}>Administration</p>
                    <h1>Paramètres</h1>
                    <p className={styles.muted}>Gérez les accès et les membres de votre espace.</p>
                </header>
                <SettingsScreen />
            </div>
        </section>
    );
}
