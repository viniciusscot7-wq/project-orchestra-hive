import { queryOptions } from "@tanstack/react-query";
import { getConversation } from "./student.functions";
export const conversationOptions = (studentId: string) =>
  queryOptions({
    queryKey: ["study-conversation", studentId],
    queryFn: () => getConversation(),
    staleTime: 0,
  });
