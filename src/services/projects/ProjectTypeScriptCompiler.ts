import * as vscode from 'vscode';
import { promisify } from 'util';
import { exec, execFile } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { AddonMinecraftProject } from '../../core/minecraft/models/projects/AddonMinecraftProject';
import { VscodeUtils } from '../../vscode-utils/VscodeUtils';

/** Vérifie si l'add-on doit être compilé en TypeScript et lance le compilateur. */
export class ProjectTypeScriptCompiler {
    /** Compile le projet uniquement si son dossier scripts existe. */
    public static async compileIfNeeded(project: AddonMinecraftProject): Promise<void> {
        let scriptsFolder: vscode.Uri;
        try {
            scriptsFolder = VscodeUtils.getUriFromPath(project.getScriptsPath());
            if (!await VscodeUtils.isDirectory(scriptsFolder)) {
                return;
            }
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Erreur lors de la vérification du dossier "scripts" : ${error.message}`, { cause: error });
            }

            throw error;
        }

        const localCompilerPath = path.join(project.folderPath, 'node_modules', 'typescript', 'bin', 'tsc');
        try {
            await fs.promises.access(localCompilerPath);
        } catch (error) {
            if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
                throw error;
            }

            const { stderr } = await promisify(exec)('tsc', { cwd: project.folderPath });
            if (stderr) {
                throw new Error(stderr);
            }

            return;
        }

        const { stderr } = await promisify(execFile)(process.execPath, [localCompilerPath], { cwd: project.folderPath });
        if (stderr) {
            throw new Error(stderr);
        }
    }
}
