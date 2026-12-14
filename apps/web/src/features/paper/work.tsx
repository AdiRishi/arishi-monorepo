import {
  Timeline,
  TimelineDescription,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
} from "@ui-sdk/react/timeline";

import { employers } from "./content";
import { entry, inlineLink, meta, prose } from "./section";

export function WorkHistory() {
  return (
    <Timeline aria-label="Work history">
      {employers.map(({ company, href, dateTime, when, story, role }) => (
        <TimelineItem key={company} className={entry}>
          <TimelineTitle
            render={({ children, ...props }) => <h3 {...props}>{children}</h3>}
            className="text-title"
          >
            <a href={href} target="_blank" rel="noopener" className={inlineLink}>
              {company}
            </a>
          </TimelineTitle>
          <p className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 text-note text-mute">
            {role}
            <TimelineTime className={meta} dateTime={dateTime}>
              {when}
            </TimelineTime>
          </p>
          <TimelineDescription render={<div />} className={`mt-3 ${prose}`}>
            {story.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </TimelineDescription>
        </TimelineItem>
      ))}
    </Timeline>
  );
}
