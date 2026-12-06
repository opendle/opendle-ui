/** Default English text of the identity components. */
export interface PasskeyListLabels {
    readonly title: string;
    readonly empty: string;
    /** The accessible name of the loading sign. The default is the title. */
    readonly loading?: string;
    readonly add: string;
    readonly adding: string;
    readonly unnamed: string;
    readonly added: string;
    readonly lastUsed: string;
    readonly rename: string;
    readonly remove: string;
    readonly removeTitle: string;
    readonly cancel: string;
}
export declare const passkeyListLabels: PasskeyListLabels;
export interface ApiTokenListLabels {
    readonly title: string;
    readonly create: string;
    readonly createTitle: string;
    readonly name: string;
    readonly submit: string;
    readonly createdTitle: string;
    readonly secret: string;
    readonly copy: string;
    readonly copied: string;
    readonly done: string;
    readonly empty: string;
    readonly created: string;
    readonly expires: string;
    /** The text before the age of the last use. */
    readonly lastUsed?: string;
    /** The text of a token that has no use yet. */
    readonly neverUsed?: string;
    /** The accessible name of the loading sign. The default is the title. */
    readonly loading?: string;
    readonly rename?: string;
    readonly role?: string;
    readonly revoke: string;
    readonly revokeTitle: string;
    readonly cancel: string;
    readonly close: string;
}
export declare const apiTokenListLabels: ApiTokenListLabels;
export interface AvatarUploadLabels {
    readonly title: string;
    readonly upload: string;
    readonly replace: string;
    readonly remove: string;
    /** The title of the crop dialog. */
    readonly cropTitle: string;
    /** The accessible name of the frame that moves the picture. */
    readonly position: string;
    readonly zoom: string;
    readonly save: string;
    readonly cancel: string;
    readonly close: string;
}
export declare const avatarUploadLabels: AvatarUploadLabels;
//# sourceMappingURL=identityLabels.d.ts.map