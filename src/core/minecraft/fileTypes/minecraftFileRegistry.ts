import { MinecraftFileId } from "./MinecraftFileId";
import { MinecraftFileType } from "./MinecraftFileType";
import { behaviorPackFileRegistry } from "./behaviorPackFileRegistry";
import { resourcePackFileRegistry } from "./resourcePackFileRegistry";

/** Registre complet des types de fichiers Minecraft pris en charge. */
export const minecraftFileRegistry: Record<MinecraftFileId, MinecraftFileType> = {
    ...behaviorPackFileRegistry,
    ...resourcePackFileRegistry
};
