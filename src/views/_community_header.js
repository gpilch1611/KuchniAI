import { useEffect, useState } from "react";
import { FB, FT, ME, TIERS } from "../constants.js";
import FamilySpace from "../components/FamilySpace.jsx";
import {
  getTier,
  tierOf,
  getCommunityLimitsByTier,
  gId,
  mergeRealtimeMessages,
  getTabButtonStyle,
} from "../utils/coreHelpers.js";
import { getGroups, saveGroups, getJoined, saveJoined } from "../lib/communityGroupsLocal.js";
import {
  createCommunityGroup,
  getCommunityGroupMessages,
  getCommunityGroups,
  joinCommunityGroup,
  leaveCommunityGroup,
  sendCommunityGroupMessage,
  subscribeCommunityGroupChat,
  unsubscribeCommunityGroupChat,
  getSocialModuleStatus,
} from "../services/social.js";
