/**
 * Représente le contenu du fichier package.json d'un projet d'add-on Minecraft.
 * @verified
 */
export interface AddonPackageJson {
    /**
     * Le nom du package, généralement basé sur l'ID du projet Minecraft.
     */
    name: string;

    /**
     * La version du package, au format SemVer (par exemple, "1.0.0").
     */
    version: string;

    /**
     * La description du package, qui peut être utilisée pour fournir des informations sur l'add-on.
     */
    description?: string;

    /**
     * L'auteur du package, généralement le nom de l'auteur de l'add-on.
     */
    license?: string;
    
    /**
     * Le type de module utilisé dans le projet. Peut être "module" pour les modules ECMAScript ou "commonjs" pour les modules CommonJS.
     */
    type?: "module" | "commonjs";

    /**
     * Les dépendances du package, représentées sous forme d'un objet où les clés sont les noms des packages et les valeurs sont les versions correspondantes.
     */
    dependencies: Record<string, string>;

    /**
     * Les dépendances de développement du package, représentées sous forme d'un objet où les clés sont les noms des packages et les valeurs sont les versions correspondantes. Ces dépendances sont utilisées uniquement pendant le développement et ne sont pas incluses dans la version finale de l'add-on.
     */
    devDependencies?: Record<string, string>;

    /**
     * Les scripts définis dans le package.json, représentés sous forme d'un objet où les clés sont les noms des scripts et les valeurs sont les commandes correspondantes. Ces scripts peuvent être exécutés via npm ou yarn pour automatiser certaines tâches liées au projet.
     */
    scripts?: Record<string, string>;
}