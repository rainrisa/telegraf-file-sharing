import mongoose, { Model, Schema, model } from "mongoose";
import { User } from "telegraf/typings/core/types/typegram.js";
import { DatabaseStrategy } from "../interfaces.js";

export interface MessageDocument {
  shareId: number;
  messageIds: number[];
}
export type UserDocument = User & {
  is_deactivated?: boolean;
  is_blocked?: boolean;
};

export const MessageModel = model<MessageDocument>(
  "message",
  new Schema({
    shareId: { type: Number, required: true, unique: true },
    messageIds: { type: [Number], required: true },
  }),
);
export const UserModel = model<UserDocument>(
  "user",
  new Schema({
    id: { type: Number, required: true, unique: true },
    is_bot: { type: Boolean, required: true },
    first_name: { type: String, required: true },
    last_name: { type: String },
    username: { type: String },
    language_code: { type: String },
    is_premium: { type: Boolean },
    added_to_attachment_menu: { type: Boolean },
    is_deactivated: { type: Boolean },
    is_blocked: { type: Boolean },
  }),
);

export class MongoDB implements DatabaseStrategy {
  db: typeof mongoose;
  MessageModel: Model<MessageDocument>;
  UserModel: Model<UserDocument>;
  databaseUrl: string;

  constructor(uri: string) {
    this.db = mongoose;
    this.MessageModel = MessageModel;
    this.UserModel = UserModel;
    this.databaseUrl = uri;
  }

  async initialize() {
    await this.db.connect(this.databaseUrl);
  }

  async saveMessages(shareId: number, messageIds: number[]) {
    await new this.MessageModel({
      shareId,
      messageIds,
    }).save();

    return shareId;
  }

  async getMessages(shareId: number) {
    return (await this.MessageModel.findOne({ shareId }))?.messageIds;
  }

  async saveUser(user: User) {
    await this.UserModel.updateOne(
      { id: user.id },
      { $set: { ...user, is_deactivated: false, is_blocked: false } },
      { upsert: true },
    );
    return user;
  }

  async deactivateUser(userId: number) {
    await this.UserModel.updateOne(
      { id: userId },
      { $set: { is_deactivated: true } },
    );
  }

  async blockUser(userId: number) {
    await this.UserModel.updateOne(
      { id: userId },
      { $set: { is_blocked: true } },
    );
  }

  async getTotalUsers() {
    return this.UserModel.countDocuments();
  }

  async getTotalActiveUsers() {
    return this.UserModel.countDocuments({ is_deactivated: { $ne: true } });
  }

  async *getAllUsers() {
    const limit = 100;
    let lastId: number | undefined;

    while (true) {
      const query =
        lastId === undefined
          ? { is_deactivated: { $ne: true } }
          : { is_deactivated: { $ne: true }, id: { $gt: lastId } };
      const users = await this.UserModel.find(query, undefined, { limit }).sort(
        {
          id: 1,
        },
      );

      for (const user of users) {
        yield user;
      }

      if (users.length < limit) {
        break;
      }

      lastId = users[users.length - 1].id;
    }
  }
}
